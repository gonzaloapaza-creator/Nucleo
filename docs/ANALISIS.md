# NÚCLEO: análisis de diseño y arquitectura

Fecha: 17 de diciembre de 2026. Versión analizada: la carpeta actual, `package.json` 5.0.0. No hay control de versiones.
Alcance: `js/`, `css/`, `index.html`, `assets/`, `tests/`, `tools/` y la documentación. Se ignoran `respaldos/`, `test-results/` y `node_modules/`.
No se modificó ningún archivo existente. Todo lo nuevo está en `docs/` y `tools/analisis/`. Las cifras se reproducen con los comandos del [anexo](#anexo-cómo-reproducir).

Convención: cada afirmación lleva su evidencia (`archivo:línea`, una medición o un dato generado en `docs/analisis-datos/`). Lo que es criterio de diseño va marcado como **(opinión)**.

---

## 1. Resumen

**Estado.** La base técnica es sólida: 60 FPS con 110 enemigos, guardado robusto y 39 pruebas que pasan. Lo que falla es el diseño. La campaña dura unos **4 minutos de combate** (225–262 s). En la simulación la completaron **120 de 120 partidas sin una sola derrota**, incluido un jugador con 35 % de aciertos en Intenso y sin LITH.

**Fortalezas.**
1. Ingeniería cuidada: el motor es determinista y no depende del DOM, hay checkpoints validados y accesibilidad real (zurdos, asistencia, movimiento reducido, mando). El dibujo tarda 1,5 ms por fotograma (p95 2,7 ms).
2. La premisa tiene un giro propio: las máquinas no se rebelan, sino que obedecen un protocolo que clasifica a los evacuados como «fuga de material» (`js/campaign.js:50`). LITH tiene además un arco de personaje (`js/campaign.js:67`).
3. Audio 100 % sintetizado, con seis arreglos y capas por estado. No depende de recursos externos.

**Problemas principales.**
1. **No hay desafío.** Ningún perfil pierde la campaña. El jefe del capítulo 4 dura **2,6 s** en pantalla y nunca hay más de **2 enemigos vivos a la vez** (perfil medio, capítulos 1–4).
2. **Las decisiones son triviales.** Desde el capítulo 3 casi todo muere de un disparo (desde el 4, todo salvo el tanque). Potencia domina por crédito. Hay **una sola elección de módulo** por campaña.
3. **La respuesta al disparar es plana.** No hay pausa de impacto, la sacudida es de 3 px y los enemigos miden 15–26 px.
4. **La identidad visual es genérica** y choca con los retratos de LITH. Esos retratos son **imágenes generadas con ChatGPT (gpt-image)** según sus metadatos C2PA, y CREDITOS.md lo niega.
5. **Hay deuda técnica.** No hay Git, hay 46 comparaciones `chapter === N` repartidas en 6 archivos, 11 parches de prototipo y 112 selectores CSS duplicados entre hojas.

---

## 2. Análisis por sección

### A. Bucle de juego

**Segundo a segundo.** Los enemigos aparecen **de uno en uno** en campaña (`js/engine.js:592`), cada 1,75 s en el capítulo 1 y cada 1,35 s después (`js/engine.js:198`). Antes de aparecer muestran un aviso de 0,65 s (`js/engine.js:332`). El arma alcanza 470 unidades (`js/campaign.js:5`) y el anillo de aparición está a 294 (`js/config.js:6`): todo enemigo está a tiro desde que aparece. Un explorador tarda entre 9,9 s (capítulo 1) y 7,3 s (capítulo 5) en llegar al núcleo ([numeros.md, B2](analisis-datos/numeros.md)). En la práctica, la acción es «mover el cursor al punto más cercano y mantener el clic».

**Minuto a minuto.** Un capítulo son 3 fases de 11–24 s y 3 talleres. En un minuto hay como máximo 3 pulsos (recarga de 18 s, `js/config.js:255`), aproximadamente una activación de LITH (8 s de actividad y 35 s de recarga, `js/campaign.js:4`) y 2 o 3 visitas al taller.

**Partida a partida.** La campaña tiene 15 fases y 14 talleres ([simulacion.md, taller típico](analisis-datos/simulacion.md)) y unos 225 s de combate. Una partida de Supervivencia dura entre 5 y 8 minutos y termina en la oleada 25–35 con buena puntería. Con puntería baja termina en la oleada 5 ([C](#c-simulación)).

| Decisión del jugador | ¿Real o trivial? | Evidencia |
|---|---|---|
| A quién disparar | **Trivial.** Hay 2 enemigos vivos como máximo (perfil medio, capítulos 1–4) y casi todos caen de un disparo desde el capítulo 3 | Máximo de enemigos simultáneos y TTK: [simulacion.md](analisis-datos/simulacion.md), [numeros.md B3](analisis-datos/numeros.md) |
| Cuándo usar el pulso | Poco relevante en campaña, real ante el jefe de Supervivencia | El perfil «pánico» (pulso a 60 u del núcleo) completa la campaña igual que el «táctico» |
| Cuándo activar LITH | **Trivial.** Lo óptimo es usarla en cuanto está lista: no tiene coste y solo recarga fuera de uso (`js/engine.js:82-96`) | El perfil malo con y sin LITH completa 10/10 campañas |
| Qué comprar | **Trivial.** «Un poco de todo» gana a cualquier especialización; el Amplificador es una trampa | [Estrategias](#tabla-c4) |
| Qué módulo elegir | 1 sola elección por campaña, entre 3 opciones al azar | `js/app.js:582`, `js/engine.js:139,149`; [hallazgo 2](#3-hallazgos-previos) |
| Cuándo empezar la siguiente fase | **Trivial.** El taller no tiene presión de tiempo ni recompensa por esperar | `js/app.js:862-868` |
| Prioridad de LITH (peligroso, cercano, débil) | Solo actúa durante la asistencia, con 2 enemigos en pantalla | `js/engine.js:386-407` |
| Blindaje frente a Potencia en Supervivencia | **Real.** Con el perfil medio, comprar solo Potencia muere en el primer Centinela (oleada 5) en 6 de 10 partidas | [Tabla C4](#tabla-c4) |

Conclusión **(opinión)**: el bucle de segundo a segundo no plantea problemas espaciales ni de prioridad, el de minuto a minuto no plantea decisiones económicas y el de partida a partida es demasiado corto para que exista una progresión.

### B. Números

El script [`tools/analisis/numeros.cjs`](../tools/analisis/numeros.cjs) carga `config.js`, `campaign.js` y `engine.js` en Node y genera [`docs/analisis-datos/numeros.md`](analisis-datos/numeros.md), con todas las tablas. Extracto:

**B1. DPS del jugador (100 % de aciertos)** (`js/config.js:251-252`):

| Potencia \ Cadencia | 0 | 2 | 4 | 6 | 8 |
|---|---|---|---|---|---|
| 0 | 33 | 44 | 59 | 79 | 107 |
| 3 | 67 | 90 | 121 | 162 | 219 |
| 6 | 137 | 184 | 247 | 333 | 448 |
| 9 | 280 | 377 | 507 | 682 | 917 |

**B2. Enemigos.** La vida base en campaña es `20 + 5·(capítulo−1) + 2·fase` y la velocidad `23 + 2,2·capítulo` (`js/engine.js:195-196`). En Normal, la vida base solo crece **×2,09** del capítulo 1 al 5 (22 → 46) y la velocidad **×1,35** (25 → 34 u/s). Entre Relax e Intenso la diferencia es ×1,5 en vida y ×1,41 en velocidad (`js/config.js:19-41`). Los jefes de campaña tienen 656 PV (Centinela) y 1564 PV (Controlador) en Normal (`js/engine.js:367`).

**B3. Tiempo para eliminar, con los niveles del jugador típico** (perfil medio, Normal):

| Momento | Potencia/Cadencia | Explorador | Tanque | Margen del explorador* |
|---|---|---|---|---|
| Capítulo 1, fase 1 | 0/0 | 2 disparos · 0,43 s | 6 · 2,15 s | 10× |
| Capítulo 2, fase 2 | 3/3 | 2 · 0,28 s | 4 · 0,83 s | 14× |
| Capítulo 3, fase 2 | 5/4 | **1 disparo** | 3 · 0,47 s | 35× |
| Capítulo 5, fase 3 | 9/7 | **1 disparo** | 2 · 0,15 s | 48× |

\*Margen = tiempo que tarda en llegar al núcleo ÷ tiempo para eliminarlo con 60 % de aciertos.

El pulso base (40 de daño) mata de un golpe a exploradores, veloces y tiradores hasta el capítulo 3 ([B3, pulso](analisis-datos/numeros.md)).

**B4. Créditos frente a precios.** La composición escrita de la campaña da 2746 ¢ (bajas y bonificaciones, `js/engine.js:351, 808`). El jugador típico gasta 2461 ¢ en 14 talleres y termina con Potencia 9, Cadencia 7, Blindaje 6 y Amplificador 0 ([taller típico](analisis-datos/simulacion.md)). En cada taller compra 1 o 2 niveles: el ingreso de una fase (69–353 ¢) se acerca al precio del siguiente nivel (34–387 ¢), así que **casi nunca hay que elegir**: se compra lo que alcanza.

**B5. Valor por crédito** (aumento de DPS por cada 100 ¢):

| Nivel actual | Potencia | Cadencia | Blindaje (+% de vida) | Amplificador (+% de daño del pulso) |
|---|---|---|---|---|
| 0 | **79 %** | 38 % | 118 % | 52 % |
| 3 | **35 %** | 15 % | 26 % | 23 % |
| 6 | **16 %** | 6 % | 8 % | 10 % |

Puntos señalados:
- **Mejora dominante: Potencia.** Da +27 % de DPS por nivel frente al +16 % de Cadencia, es más barata y su precio crece más despacio (×1,31 frente a ×1,36, `js/config.js:141-157`). Además, mejora el pulso y el satélite (`js/config.js:254`, `js/engine.js:632`). Cadencia tiene tope en el nivel 12 (`js/engine.js:303`).
- **Trampa: Amplificador.** Ni el perfil bueno ni el típico lo compran. Si se prioriza, 4 de cada 10 campañas se bloquean en el capítulo 5 ([C4](#tabla-c4)).
- **Curva plana o inversa.** El DPS típico crece ×24 en la campaña (33 → unos 790), mientras la vida enemiga crece ×2,09. La campaña **se vuelve más fácil** a medida que avanza.
- **Densidad constante.** Lote de 1 y 1,35 s de intervalo en los capítulos 2–5 (`js/engine.js:198, 592`). Hay entre 5 y 8 enemigos por fase (`js/campaign.js:16-71`).
- **Tramos sin desafío.** Los capítulos 1–4 completos. En el capítulo 5 solo exige algo el controlador: vida mínima del 75 % con el perfil malo en Intenso.
- **Supervivencia** usa otra curva: la vida crece ×1,17 por oleada desde la 5 (`js/engine.js:200-209`). La oleada 5 trae un Centinela de 1039 PV que es un muro para jugadores débiles (B2 y C).

### C. Simulación

Método ([`tools/analisis/simular.cjs`](../tools/analisis/simular.cjs)): usa el motor real a 1/120 s y reintenta desde el checkpoint al perder, como el botón Reintentar. Los perfiles se definieron como bots:

| Perfil | Aciertos (medidos) | Reacción | Pulso | LITH |
|---|---|---|---|---|
| Buena | 90 % | 0,2 s, prioriza amenazas e interferidores | Táctico (≥3 enemigos en el anillo o proyectil cerca) | Con ≥4 enemigos o con jefe |
| Media | 60 % | 0,35 s, el más cercano | Reactivo (enemigo a <90 u) | En cuanto está lista |
| Mala | 36 % | 0,55 s, el más cercano | Pánico (enemigo a <60 u) | En cuanto está lista |
| Mala sin LITH | 36 % | 0,55 s | Pánico | Nunca |

Compras: la estrategia de `tests/campaign.test.cjs:16-23` (reparar por debajo del 65 % y alternar Potencia, Cadencia y Blindaje). Se usaron 10 semillas por combinación y 420 partidas en total: 120 de campaña, 120 de Supervivencia, 120 de estrategias en Supervivencia y 60 de estrategias en campaña. El cálculo tarda 27 s. Tablas completas en [simulacion.md](analisis-datos/simulacion.md).

**Campaña (medianas de 10 semillas):**

| Dificultad | Perfil | Completadas | Combate (s) | Derrotas | Vida mínima |
|---|---|---|---|---|---|
| Relax | Buena · Media · Mala · Mala sin LITH | 10/10 en todos | 236 · 239 · 250 · 257 | 0 | 96 · 96 · 93 · 96 % |
| Normal | Buena · Media · Mala · Mala sin LITH | 10/10 en todos | 225 · 228 · 242 · 253 | 0 | 92 · 92 · 83 · 85 % |
| Intenso | Buena · Media · Mala · Mala sin LITH | 10/10 en todos | 221 · 227 · 247 · 262 | 0 | 90 · 90 · 75 · 79 % |

**Por capítulo, Normal** (duración · vida mínima; ninguna derrota):

| Capítulo | Buena | Media | Mala | Mala sin LITH |
|---|---|---|---|---|
| 1 | 36 s · 100 % | 36 s · 100 % | 41 s · 100 % | 45 s · 100 % |
| 2 | 32 s · 100 % | 33 s · 100 % | 36 s · 100 % (aux ≥ 90) | 40 s · 100 % (aux ≥ 90) |
| 3 | 48 s · 100 % | 49 s · 100 % | 56 s · 100 % | 58 s · 100 % |
| 4 | 36 s · 100 % | 36 s · 100 % | 37 s · 100 % | 37 s · 100 % |
| 5 | 72 s · 92 % | 72 s · 92 % | 72 s · 83 % | 72 s · 85 % |

- En los 120 recorridos **no hubo ninguna derrota**. La peor vida mínima fue el 43 %, en un solo caso: perfil malo sin LITH, Intenso, capítulo 5. La dificultad solo cambia la duración en ±20 s.
- Los capítulos 1–4 no restan vida a ningún perfil. El equipo auxiliar del capítulo 2 nunca baja del 74 %, ni siquiera con el perfil malo en Intenso.
- **Esperas por temporizador** (perfil medio, Normal): el 33 % del capítulo 3 y el **54 % del capítulo 5** se pasan solo con refuerzos, esperando a que el objetivo avance. El capítulo 5 dura siempre 72 s porque la evacuación está fijada en 72 s (`js/campaign.js:5`).
- **Jefes**: el Centinela del capítulo 4 está vivo entre 1,9 y 3,5 s, y el controlador entre 4,9 y 7,1 s.
- **Las 120 campañas terminan con un módulo pendiente sin elegir**: el del jefe final, porque después del capítulo 5 no hay taller.

**Supervivencia: oleada en la que se pierde** (mediana, con mínimo y máximo):

| Perfil | Relax | Normal | Intenso |
|---|---|---|---|
| Buena | 35 (33–37) · 8 min | 30 (27–31) · 6 min | 26 (24–29) · 5 min |
| Media | 31 (27–33) | 25 (15–27) | **5** (5–20) |
| Mala | 27 (23–31) | **5** (5–10) | **5** (5–5) |
| Mala sin LITH | 23 (5–25) | **5** (5–5) | **5** (5–5) |

47 de 120 partidas terminan en la oleada 5, la del primer Centinela. La subida de dificultad entre la oleada 4 y la 5 es un muro, mientras que la campaña completa no ofrece resistencia.

<a id="tabla-c4"></a>**C4. Estrategias de taller** (Normal, oleada alcanzada en Supervivencia y resultado en Campaña con el perfil medio):

| Estrategia | Supervivencia, media | Supervivencia, buena | Campañas completadas |
|---|---|---|---|
| Equilibrada | **25** | **30** | 10/10 |
| Solo Potencia | 5 | 10 | 10/10 (vida mínima 58 %) |
| Solo Cadencia | 5 | 5 | **0/10** (bloqueada en el capítulo 5) |
| Blindaje primero | 15 | 20 | 10/10 |
| Amplificador primero | 5 | 10 | 6/10 |
| Potencia y Cadencia, sin Blindaje | 5 | 26 | 10/10 |

Límites de la simulación: los bots ven todo el campo y no se distraen. El perfil malo falla al azar, pero siempre elige un objetivo razonable. Un humano peor podría perder algo más, aunque los márgenes (vida mínima ≥ 75 % en el peor caso de campaña) dejan muy poco espacio para que eso ocurra.

### D. Enemigos y jefes

| Tipo | Movimiento real | Ataque real | Respuesta que exige | ¿Cambia el juego? |
|---|---|---|---|---|
| Explorador | Línea recta hacia el núcleo (`js/engine.js:738-740`) | Contacto y desaparece (`js/engine.js:741-746`) | Dispararle | No: es la unidad base |
| Veloz | Recta. Cada 3,5 s carga 0,6 s y acelera ×2 durante 0,6 s (`js/engine.js:677-688`) | Contacto | Ninguna distinta: muere de 1 disparo desde el capítulo 1, fase 3 | No |
| Tanque | Recta, lento (×0,6) | Contacto. Reduce un 40 % el daño de los **disparos** a aliados a menos de 62 u (`js/engine.js:613-618, 411`). Pulso, arco y satélite lo ignoran | Matar primero al tanque o usar el pulso | Poco: hay como mucho 2 enemigos vivos y el escudo no lo protege a él mismo |
| Tirador | Recta, se detiene a 190 u de su objetivo | Proyectil a 105 u/s cada 3,8 s con línea roja de 0,7 s (`js/engine.js:689-700, 535-549`). **Solo el pulso destruye proyectiles** (`js/engine.js:505-511`); el disparo no los intercepta (`js/engine.js:440-452`), aunque la descripción diga «interceptables» (`js/config.js:90`) | Matarlo antes de que dispare o guardar el pulso | **Sí**, aunque desde el capítulo 3 muere de un disparo |
| Divisor | Recta | Al morir suelta 2 fragmentos (`js/engine.js:563-572`) | Dos disparos más | No |
| Soporte | Recta, lento | Cura el 6 % de la vida máxima a aliados a menos de 80 u cada 2,5 s (`js/engine.js:659-676`) | Prioridad | No: desde el capítulo 3, él y casi todos sus aliados mueren de un disparo y no hay nada que curar |
| Interferidor (soporte en el capítulo 3) | Igual que el soporte | Detiene la transmisión mientras vive (`js/engine.js:364, 788-792`) | Prioridad absoluta | **Sí**, el único cambio de prioridad real |
| Atacantes de C-02 (veloz y tirador en el capítulo 2) | Hacia el equipo auxiliar, a 110 u del núcleo (`js/engine.js:365, 654, 771`) | Dañan el equipo auxiliar | Prioridad | Poco: el auxiliar nunca baja del 74 % |
| Centinela | Se detiene a 230, 175 y 125 u según la fase (`js/engine.js:710-711`). El pulso lo empuja 18 u, no 55 (`js/engine.js:498`) | Proyectil cada 3,4, 2,8 y 2,1 s con aviso de 1 s; en la fase 3 hace ×1,25 de daño (`js/engine.js:712-722`) | Pulso en el momento justo | En Supervivencia sí (muro en la oleada 5). En el capítulo 4 dura 2,6 s |
| Controlador (capítulo 5) | Como el Centinela | Además: 1,4 s de inmunidad al cambiar de fase, daño limitado en cada umbral, ráfaga doble en la fase 2 e invoca 2 veloces en la fase 3 (`js/engine.js:410-415, 707, 717-727`) | Pulso y prioridad | Algo: es el único enemigo que baja la vida del jugador en campaña |

Código inalcanzable: la rama de contacto del jefe (`js/engine.js:729-736`, `d < 58`) nunca se ejecuta, porque el jefe se detiene como muy cerca a 125 u.

Veredicto **(opinión)**: solo el tirador, el interferidor y los jefes piden una respuesta distinta. El resto son la misma bolita con otra velocidad. Como desde el capítulo 3 casi todos mueren de un disparo (desde el 4, todos salvo el tanque), en la práctica no se distinguen. Ninguno ataca desde varios ángulos, rodea, se oculta, se agrupa en formación ni obliga a girar la torreta con rapidez.

### E. Sensación al jugar

| Evento | Imagen | Sonido | Sacudida | Pausa de impacto | Evidencia |
|---|---|---|---|---|---|
| Disparar | Rayo instantáneo de 0,11 s y fogonazo de 4 px durante unos 0,07 s. El retroceso (`recoil`) **se calcula pero no se dibuja** | Onda cuadrada de 920–1080 a 180 Hz durante 90 ms más ruido; limitado a 1 cada 55 ms | No | No | `js/renderer.js:321-326, 575, 1123`; `js/audio.js:216-221` |
| Acertar | Destello blanco del enemigo (0,11 s), 3 chispas y 2 partículas. Sin número de daño ni retroceso del enemigo | Ruido de 60 ms (o tintineo si está blindado o escudado) | No | No | `js/engine.js:418`; `js/renderer.js:349-361, 921-930`; `js/audio.js:222-237` |
| Eliminar | 10 partículas, 8 chispas, 4 restos, un anillo, una mancha de 7 s y el texto «+recompensa» | Triángulo de 140 a 40 Hz durante 160 ms más ruido | No (solo el jefe: 5 px) | No | `js/renderer.js:362-380`; `js/audio.js:238-246` |
| Recibir daño | Viñeta roja de 0,25 s, marca en el anillo del núcleo y 8 chispas | Golpe grave de 100 a 38 Hz | 3 px que se disipan en unos 0,17 s | No | `js/renderer.js:408-421, 568-573`; `js/audio.js:247-251` |
| Pulso | Anillo de 0,6 s y 24 chispas; aviso de texto con el recuento | Barrido de 60 a 190 Hz durante 0,6 s | 2,5 px | No | `js/renderer.js:391-405`; `js/app.js:141-144` |
| Móvil | — | — | — | — | No hay `navigator.vibrate` en el código |

La sacudida se aplica en píxeles CSS antes de escalar (`js/renderer.js:571`): son 3 px sobre un campo de 635 px. En 120 FPS de simulación no hay ningún mecanismo de congelación de fotogramas.

Frente a un shooter arcade **(opinión)**: el género espera pausa de impacto de 30–80 ms en eliminaciones y golpes fuertes, sacudida proporcional al evento, retroceso visible de la torreta, empuje del enemigo al recibir el impacto, proyectiles o trazadoras con peso, variación de tono en impactos encadenados y una explosión que se lea a distancia. NÚCLEO tiene la base (destello, partículas, sonido por evento), pero con amplitudes de interfaz web: todo es pequeño, breve y sin pausa. Si a eso se suma que en la mayoría del juego cada enemigo muere de un disparo, cada acierto termina sintiéndose como un clic en un formulario.

### F. Presentación

Capturas reales con Playwright y Edge 159, en un perfil temporal ([`tools/analisis/capturas.cjs`](../tools/analisis/capturas.cjs)):

| Pantalla | 1366×768 | 390×844 (táctil) |
|---|---|---|
| Menú | [menú](analisis-capturas/1366x768-1-menu.png) | [menú](analisis-capturas/390x844-1-menu.png) |
| Historia | [historia](analisis-capturas/1366x768-2-historia.png) | [historia](analisis-capturas/390x844-2-historia.png) |
| Combate, capítulo 1 (7 s sin disparar) | [combate](analisis-capturas/1366x768-3-combate-c1.png) | [combate](analisis-capturas/390x844-3-combate-c1.png) |
| Taller | [taller](analisis-capturas/1366x768-4-taller.png) | [taller](analisis-capturas/390x844-4-taller.png) |
| Combate, capítulo 5 con el jefe* | [jefe](analisis-capturas/1366x768-5-combate-c5-jefe.png) | [jefe](analisis-capturas/390x844-5-combate-c5-jefe.png) |

\*Repetición del capítulo 5 alcanzada avanzando la simulación dentro de la página. El subtítulo de LITH queda congelado porque su reloj solo avanza por fotograma: es un efecto de la captura, no del juego.

![Combate en escritorio](analisis-capturas/1366x768-3-combate-c1.png)

Mediciones ([capturas.json](analisis-datos/capturas.json)):

| Medida | 1366×768 | 390×844 |
|---|---|---|
| Diámetro del campo | 635 px (83 % de la altura) | 366 px (**43 %**) |
| Tamaño de los enemigos en pantalla | Explorador 26, veloz 22, tanque 41, fragmento 14, jefe 57 px | Explorador **15**, veloz 12, tanque 23, fragmento **8**, jefe 33 px |
| Franjas de interfaz | Columnas laterales | Arriba 214 px más abajo 178 px = **46 % de la altura** |
| Textos de teclado en pantalla táctil | — | «LISTO · ESPACIO», «LISTA · A», «Pulso · Espacio» y en la historia «mantén clic… Espacio» |
| Etiqueta «APUNTAR» | — | Se superpone 4 px al mando en reposo y queda tapada al moverlo hacia abajo |
| Fuente principal | Bahnschrift (`css/styles.css:21`) | Igual: solo se ve porque esta máquina es Windows |

Evaluación **(opinión)**:
- **Jerarquía visual.** En combate, los seis paneles que rodean el campo tienen el mismo peso que él, y el campo es azul oscuro con poco contraste. El ojo va antes a las tarjetas que a los enemigos, que son pequeños polígonos color salmón. En el taller, la primera pantalla móvil la ocupan la vista previa, la recomendación de LITH y el saldo; las mejoras quedan por debajo. En escritorio, la tarjeta «Reparación 100 → 100» se muestra aunque no haga nada y queda cortada por la barra inferior.
- **Legibilidad.** Los textos se leen bien. Lo que no se lee son los enemigos en móvil (8–15 px) y las etiquetas dibujadas en el lienzo con 10 px (`js/presentation.js:34, 40, 43`). En móvil, «CORREDOR DE EVACUACIÓN» queda encima del campo.
- **Identidad.** El menú es una tarjeta de aplicación web con selectores segmentados y chips («Sin conexión», «Ratón · Táctil · Mando»). Cada escenario se distingue solo por un tinte del 7,5 % de opacidad (14 % en el capítulo 2) y 8 adornos en el borde (`js/presentation.js:9-25`). Con capturas sin texto no se reconoce el juego.
- **Coherencia.** Los retratos son ilustraciones anime en mapa de bits, con sombreado suave. En combate se muestran en miniaturas de 34–48 px y en la historia y el taller, de 64 a 128 px de ancho (`css/campaign.css:29-30, 44, 110, 148, 240-248`). El mundo es vectorial y plano. Las tipografías son de sistema y en el canvas se usa «Segoe UI» fija (`js/presentation.js:34, 40, 43, 57`). Son tres lenguajes visuales sin puente entre ellos.

### G. Arquitectura

Mapa ([arquitectura.md](analisis-datos/arquitectura.md)). Orden de carga en `index.html:21-31`; todo cuelga de un espacio global `window.Nucleo`:

```
config.js ──┬──> storage.js
            ├──> engine.js <──── campaign.js
            └──> renderer.js <── presentation.js (parchea prototipos) ──> audio.js
campaign.js ──> aura.js ··(llamada diferida)··> lith.js
app.js ──> depende de 9 módulos: pantallas, entradas, HUD, guardado, bucle a 120 Hz
Flujo de eventos: Engine.emit → app.event() → renderer.event() · aura.event() · audio.effect() · DOM
```

- **Eventos**: 34 tipos emitidos por el motor, todos con algún consumidor. El vínculo es un único *callback* sin tipos (`js/engine.js:9-10`, `js/app.js:80-175`).
- **Acoplamientos**:
  - `Renderer.layout()` lee identificadores del DOM (`js/renderer.js:104-159`), así que el renderizador depende del HTML y del CSS.
  - `app.js` modifica el estado interno del motor directamente (`js/app.js:864`: `engine.s.phase = "chapterEnd"` antes de `advanceChapter`), y las pruebas repiten ese truco (`tests/campaign.test.cjs:95`). El flujo de capítulos vive en la interfaz, no en el motor.
  - `aura.js` usa `N.lithExpression`, que se define en un archivo cargado después; solo funciona porque se evalúa al llamar (`js/aura.js:26`).
- **Reglas por capítulo**: 46 comparaciones `chapter <op> N` (22 en `engine.js`, 14 en `app.js`, 4 en `presentation.js`, 3 en `aura.js`, 2 en `lith.js` y 1 en `storage.js`). Los «5 capítulos» y las «3 fases» están fijados en `js/engine.js:114, 139, 149, 828`, `js/storage.js:35-36, 76, 96` y `js/app.js:582, 667, 669`.
- **Parches de prototipo** (`js/presentation.js`): 11 en total. Seis reemplazan métodos existentes (`Renderer.stage`, `enemy` dos veces en las líneas 46 y 54, `core`; `AudioEngine.apply`, `setMood`, `schedule`). Los cuerpos originales de `setMood` y `schedule` en `js/audio.js:135-141, 315-382` (unas 75 líneas) **no se ejecutan nunca**.
- **Código muerto**:
  - La rama de contacto del jefe (`js/engine.js:729-736`).
  - `recoil`, `death`, `motes`, `cracks`, `smokeTimer`, `sparkTimer` y `fieldRadius` en `js/renderer.js`.
  - `visualEvents` y `waveInitial` en `js/engine.js:167-169` (se escriben y el juego nunca los lee).
  - `pendingScore` (`js/presentation.js:83`).
- **Duplicaciones**:
  - La conversión de partidas antiguas a Supervivencia está copiada en `js/storage.js:48` y `:63`.
  - `cancelAura` y `cancelAuraEnd` (`js/engine.js:72-81, 97-103`).
  - Dos lógicas de derrota (`js/engine.js:529-533, 777-780`).
  - Manejadores de soltar el puntero duplicados (`js/app.js:773-783, 811-819`).
  - Reinicios de pantalla repetidos (`js/app.js:328, 334, 878`).
- **CSS**: hay 3 hojas con 959 reglas en total. **112 de 426 selectores** se definen en más de una hoja y el joystick tiene 17 reglas repartidas en las 3. `campaign.css` y `visual.css` están escritas en una sola línea por regla, lo que hace muy difícil revisarlas.
- **Pruebas**: hay 39 pruebas de lógica que pasan (`npm test`, 0,8 s: 17 del motor, 15 de campaña y 7 de la compañera). Las de navegador dependen de Edge: `tests/browser.test.cjs:46` y `tests/shots.cjs:33` solo leen `NUCLEO_BROWSER_PATH`, el resto tiene la ruta de Edge como alternativa fija, y no hay navegadores de Playwright instalados.

Coste estimado **(opinión)**:

| Cambio | Puntos que hay que tocar | Esfuerzo |
|---|---|---|
| Un capítulo nuevo con objetivos existentes | `campaign.js` (datos); `presentation.js:5-8, 16-20, 99` (escena, adornos, transposición musical); `engine.js` (`updateMission`, `stageObjectiveReady`, `makeEnemy`, refuerzos, límites de 5); `app.js:667, 669` (textos del HUD); `storage.js` (validación 1–5); `lith.js:39`; pruebas | **M** (2–4 días) |
| Un capítulo con un objetivo nuevo | Lo anterior más ramas nuevas en el motor, el HUD, el renderizado del objetivo y la validación del guardado | **L** |
| Un enemigo | `config.js` (datos); un método de dibujo en `renderer.js` (lo invoca `this[e.type]`, `js/renderer.js:923`); una rama en `engine.update`; texto de aparición en `aura.js:28`; sonido en `app.js:111-115`; reserva de Supervivencia en `engine.js:224-229` | **S–M** |
| Una mecánica nueva (por ejemplo, un segundo arma o mover la torreta) | Modelo de entrada (`input.x/y/down`); 4 vías de entrada en `app.js` (ratón, teclado, joystick, mando); HUD en 3 hojas CSS; renderizador; validación estricta de guardados (`js/storage.js:22-43`); pruebas | **L** |

### H. Rendimiento

Medido con Edge 159 sin interfaz a 1366×768 y DPR 1, con dos modos de dibujo ([rendimiento.md](analisis-datos/rendimiento.md)). El modo sin interfaz limita `requestAnimationFrame` a 60 Hz, así que la medida útil es el tiempo de `renderer.draw`.

| Escenario | FPS | `draw` medio | `draw` p95 | Motor por fotograma |
|---|---|---|---|---|
| 30 enemigos, pasivo | 60 | 0,73 ms | 1,1 ms | 0,05 ms |
| 60 enemigos, pasivo | 60 | 0,95 ms | 1,6 ms | 0,05 ms |
| 110 enemigos, pasivo | 60 | 1,39 ms | 2,3 ms | 0,08 ms |
| 110 enemigos, combate al máximo (cadencia 12, arco 3, perforación 3) | 60 | 1,50 ms | 2,6 ms | 0,22 ms |
| Lo mismo sin GPU (`--disable-gpu`) | 60 | 1,42 ms | 2,7 ms | 0,20 ms |

- **Lo más costoso de `js/renderer.js`**: `enemy()`, con 0,96 ms de los aproximadamente 1,5 ms con 110 enemigos. Dentro de él, `hull()` + `plate()` crean un degradado lineal por casco y fotograma (`js/renderer.js:953-973`), y `shadow()` crea un degradado radial por enemigo y fotograma (`js/renderer.js:501-510`). Los efectos cuestan 0,09 ms gracias a los topes de partículas (`js/renderer.js:29-33`).
- **Riesgos no medidos**: móviles con DPR alto (el lienzo admite hasta 4,2 MP, `js/renderer.js:90-94`). Además, el fondo se reconstruye entero cada vez que cambia el encuadre, y el encuadre se recalcula con un `ResizeObserver` sobre 8 elementos del HUD, incluido el aviso emergente (`js/app.js:1189-1190`, `js/renderer.js:185`).
- **Conclusión**: el rendimiento **no es un problema** hoy. Margen de unas 6 veces dentro del presupuesto de 16,7 ms.

### I. Recursos y licencias

Inventario completo en [recursos.md](analisis-datos/recursos.md).

| Recurso | Tamaño | ¿Se distribuye? | Origen declarado | Origen real (evidencia) | Riesgo |
|---|---|---|---|---|---|
| 12 retratos PNG originales de LITH (`assets/LITH/*.png`) | 16,2 MB | No; solo los usa `tools/build-lith-portraits.cjs` | «Formas CSS originales» y «no se añadieron imágenes generadas» (`CREDITOS.md:7, 9`) | Manifiesto C2PA en cada PNG: `softwareAgent: ChatGPT / gpt-image`, `digitalSourceType: trainedAlgorithmicMedia`, `claim_generator: OpenAI Media Service API`, marca de agua, creados el 15-11-2026 | **Alto**: la declaración es falsa. Contexto externo, no medido aquí: tiendas como Steam piden declarar el contenido generado con IA, y en algunas jurisdicciones el arte generado tiene una protección por derechos de autor dudosa **(opinión; consultar con un profesional)**. |
| 12 WebP derivados (`assets/LITH/web/`) | 376 KB | Sí (`sw.js:5-7`) | Igual | Se derivan de los anteriores y **pierden los metadatos C2PA** al convertirse | Alto: se distribuye contenido generado sin rastro de procedencia |
| Iconos (`assets/icon*`) | 50 KB | Sí | Se mencionan en `CREDITOS.md:9`, sin autor | Sin metadatos C2PA | Bajo: falta documentar quién los creó |
| Avatar CSS de LITH (`css/campaign.css:62-75`) | — | Sí | El que declara CREDITOS | Solo aparece si falla el retrato (`css/campaign.css:33-34`) | Ninguno |
| Tipografías Bahnschrift y Segoe UI | — | No se distribuyen | Del sistema | Fuentes de Windows | Bajo en licencia. Alto en coherencia: fuera de Windows se usa `system-ui` |
| Música, efectos y voz | — | Síntesis local; SpeechSynthesis del sistema | Originales | Coincide (`js/audio.js`, `js/presentation.js:65-110`) | Ninguno |
| «Proyecto base» | — | ? | «Se conserva la atribución del proyecto base» (`CREDITOS.md:27`) | No hay ninguna atribución escrita | Medio: el origen es desconocido |
| `VERIFICACION.md:5, 79` | — | Si se publica la carpeta, sí | — | Contiene una ruta de Windows con el nombre completo del autor | Medio (privacidad) |

Carga de la primera visita: unos 713 KB sin comprimir (295 KB de código y 418 KB de recursos). Fuera del juego hay `test-results/` (98,6 MB, 410 archivos), `node_modules/` (17,7 MB) y `respaldos/` (1,4 MB).

### J. Lo único

| Elemento | ¿Propio o intercambiable? | Por qué **(opinión)** |
|---|---|---|
| Torreta central, oleadas radiales y tienda de números | Intercambiable | Es el esquema de los *defensores radiales* (y de juegos como The Tower), sin variación propia |
| Plantel de enemigos (explorador, veloz, tanque, tirador, divisor, soporte, jefe) | Intercambiable | Es la lista estándar del género, con nombres genéricos |
| Pulso de área con recarga | Intercambiable | Es la «bomba» de cualquier arcade |
| Interfaz de tarjetas oscuras con acentos cian y naranja | Intercambiable | Estética de panel de control ciencia ficción, como la de cualquier plantilla |
| **El protocolo roto**: las máquinas obedecen una orden que clasifica a los evacuados como fuga (`js/campaign.js:50`) | **Propio** | Es un giro moral: el enemigo no es malvado sino burocrático. Hoy se cuenta en una ventana y no tiene ninguna consecuencia en el juego |
| **LITH**: una IA que «contaba sistemas» y aprende «a quiénes manteníamos a salvo» (`js/campaign.js:67`) | **Propio**, con potencial | Su presencia jugable es un botón de puntería automática, subtítulos y una recomendación en el taller. No tiene opinión, no se equivoca ni cambia con el jugador |
| **Objetivos por sector** (refrigeración, señal, enlaces, evacuación) | Propio en concepto | Tres de cinco son temporizadores (`js/engine.js:786, 793, 794`). Solo la señal cambia la prioridad. Podrían ser la razón de ser de cada capítulo |
| Un solo reactor y varios nodos conectados | Propio | Da unidad geográfica. Hoy apenas se ve: la red solo aparece como una lista de capítulos («Sectores conectados a R-04», `index.html:559`) |
| Audio sintetizado con un arreglo por estado | Propio en ejecución | Seis temas; podría ser seña de identidad si reaccionara al juego (capas por amenaza o por LITH) |

Direcciones que lo harían memorable **(opinión, sin código)**:
1. Hacer del protocolo la mecánica: que las máquinas se puedan reclasificar o desactivar además de destruir, o que haya evacuados cruzando el campo a los que no se debe disparar. Que el jugador sienta el error del sistema.
2. Hacer de LITH una compañera con criterio: que proponga decisiones con coste, que discrepe, que su carga compita con otros recursos y que tenga un final que dependa de lo que se haga.
3. Hacer que cada sector cambie las reglas espaciales: núcleo descentrado, zonas que defender, rutas o cobertura. Así el capítulo se recuerda por lo que se hizo, no por el color del suelo.

---

## 3. Hallazgos previos

| # | Hallazgo | Estado | Evidencia y matiz |
|---|---|---|---|
| 1 | Torreta fija, enemigos en línea recta, tienda entre oleadas; el jugador solo apunta y dispara y usa el pulso; fórmula muy vista | **Confirmado**, con matiz | Movimiento recto en `js/engine.js:738-740`. Además del pulso existen LITH y el marcado de prioridad (`js/app.js:747-754`), pero ambos son triviales (A). La comparación con The Tower es **(opinión)**; la diferencia es que aquí se apunta a mano. |
| 2 | Las 5 mejoras solo suben números; los módulos salen de jefes; en campaña hay como mucho 2 elecciones | **Corregido**: hay **1 elección** | Las mejoras no tienen contrapartidas (`js/engine.js:283-298`). El módulo del jefe del capítulo 5 nunca se elige, porque no hay taller después del capítulo 5 (`js/engine.js:139, 149`; `js/app.js:582`). Las 120 campañas simuladas terminan con ese módulo pendiente. |
| 3 | Contenido corto y fácil; 223 s y 128 bajas; el equipo auxiliar nunca baja de 100 | **Confirmado** | `npm test` muestra 222,95 s, 128 bajas y auxiliar 100. Con los bots: 221–262 s, 0 derrotas en 120 campañas. Con mala puntería el auxiliar sí baja, pero nunca de 74. Composiciones de 5 a 8 enemigos: `js/campaign.js:16-71`. |
| 4 | Panel web genérico, campo vacío, enemigos de unos 20 px, cada escenario es un tinte y 8 adornos, Bahnschrift solo en Windows | **Confirmado**, con corrección de tamaño | Enemigos: 21–41 px en escritorio (explorador 26) y **8–23 px en móvil** (explorador 15). Máximo de 2 enemigos vivos a la vez. Escenarios: `js/presentation.js:9-25`, más los objetos de objetivo (`js/presentation.js:26-45`) y la transposición musical (`js/presentation.js:99`). Fuente: `css/styles.css:21`, `js/renderer.js:8`. |
| 5 | Choque entre retratos anime y mundo vectorial plano | **Confirmado (opinión)** | Capturas de la historia, el combate y el taller. Además, los retratos son generados con IA (hallazgo 8). |
| 6 | La historia solo se cuenta en ventanas; los objetivos son barras que no cambian el juego | **Confirmado en parte** | La historia está en un diálogo (`js/app.js:314-326`) y el cierre se muestra como texto del resultado (`js/app.js:593`). Objetivos: los capítulos 1, 4 y 5 son temporizadores (`js/engine.js:786, 793, 794`). El 2 desvía a dos tipos de enemigo y el 3 obliga a priorizar a los interferidores: cambios menores, pero reales. Los temporizadores añaden un 33–54 % de espera (C). |
| 7 | En móvil: textos de teclado, «APUNTAR» sobre el joystick, HUD de alrededor del 50 % | **Confirmado** | Interfaz del 46 % de la altura (214 + 178 de 844 px). «LISTO · ESPACIO» (`js/app.js:675`), «LISTA · A» (`js/app.js:657`), «mantén clic… Espacio» (`js/campaign.js:12`), «flechas y X» (`js/app.js:133`). «APUNTAR» se superpone 4 px al mando (`index.html:252`, `css/styles.css:915-924`, `css/visual.css:94-95`). |
| 8 | CREDITOS.md niega imágenes generadas y llama «formas CSS» a LITH; VERIFICACION.md tiene una ruta personal | **Confirmado y agravado** | `CREDITOS.md:7, 9`. Los 12 PNG llevan C2PA de **ChatGPT, gpt-image y OpenAI**, y los WebP distribuidos pierden esos metadatos. `VERIFICACION.md:5, 79` incluye el nombre completo del autor. |
| 9 | Nombre inconsistente | **Confirmado**, con corrección | Hay cuatro nombres, no tres. `package.json:2` y `sw.js:3`: «nucleo-horizonte» (y la caché sigue en `-v4-`). `index.html:14`: «NÚCLEO · **Defensa del reactor**». El nombre «NÚCLEO · Última luz» está en el manifiesto, el README y el LEEME. En la misma pantalla de menú conviven «Defensa del reactor» (encabezado) y «Campaña · Última luz». Hay unas 210 apariciones de «aura»/«AURA» en el código frente a «LITH» en pantalla. |
| 10 | Deuda técnica | **Confirmado**, con matices | No hay `.git` (aunque sí `.gitignore`). `test-results/` ocupa 98,6 MB. Los PNG ocupan 16,2 MB y no se distribuyen, pero son la fuente de `tools/build-lith-portraits.cjs`. Los parches de `presentation.js` son 11 y `enemy` aparece dos veces (líneas 46 y 54). En CSS hay 112 selectores duplicados. `app.js` tiene 1199 líneas. Hay 22 comparaciones de capítulo en `engine.js` (46 en total). En las pruebas, 4 scripts tienen la ruta de Edge como alternativa y 2 dependen solo de una variable de entorno. |

---

## 4. Backlog priorizado

Fases sugeridas: **0** higiene (antes de tocar el diseño), **1** núcleo jugable, **2** identidad y base para crecer, **3** contenido y publicación.

| Id | Problema | Impacto | Esfuerzo | Depende de | Fase |
|---|---|---|---|---|---|
| B01 | Sin Git: los respaldos son copias de carpetas y no hay historial ni ramas | Alto | S | — | 0 |
| B02 | CREDITOS.md declara en falso el origen de LITH; falta la atribución del «proyecto base» | Alto | S | P2 | 0 |
| B03 | Ruta personal con el nombre del autor en `VERIFICACION.md:5, 79` | Medio | S | — | 0 |
| B04 | Cuatro nombres de proyecto y «AURA» en el código frente a «LITH» en pantalla | Medio | S–M | P6 | 0 |
| B05 | `test-results/` (98,6 MB) y los PNG originales (16,2 MB) mezclados con el juego | Bajo | S | B01 | 0 |
| B06 | Las pruebas de navegador dependen de una ruta o variable de Edge | Bajo | S | B01 | 0 |
| B07 | Convertir `tools/analisis/simular.cjs` en una prueba de balance con umbrales (por ejemplo, «el perfil del 35 % debe perder al menos una vez en Normal») | Alto | S | B01 | 1 |
| B08 | La campaña no se puede perder: densidad constante (lote 1, 1,35 s), vida enemiga ×2 frente a DPS ×24 | **Alto** | M | B07 | 1 |
| B09 | Mejoras sin contrapartida, Potencia dominante y Amplificador como trampa | **Alto** | M | B07, P1 | 1 |
| B10 | Una sola elección de módulo por campaña; el módulo del jefe final se pierde | Alto | S | B09 | 1 |
| B11 | Objetivos de capítulo que son temporizadores; 33–54 % de espera en los capítulos 3 y 5 | **Alto** | M–L | P1, B08 | 1 |
| B12 | Enemigos indistinguibles en la práctica; los jefes mueren en 2,6–6 s; no hay amenazas espaciales | **Alto** | M | B08 | 1 |
| B13 | Respuesta plana al disparar: sin pausa de impacto, sacudida de 3 px, retroceso sin dibujar, sin vibración | **Alto** | S–M | — | 1 |
| B14 | Muro del Centinela en la oleada 5 de Supervivencia (47 de 120 partidas terminan ahí) | Medio | S | B07 | 1 |
| B15 | Reglas de capítulo dispersas (46 comparaciones) y límites de 5 capítulos y 3 fases fijados en el código | Medio | M | B07 | 2 |
| B16 | `presentation.js` parchea prototipos y hay unas 75 líneas muertas en `audio.js` | Medio | S–M | B01 | 2 |
| B17 | Tres hojas CSS que se pisan (112 selectores, 17 reglas del joystick) | Medio | M | B01 | 2 |
| B18 | `app.js` de 1199 líneas que mezcla pantallas, entradas, HUD y flujo de capítulos; el flujo debería vivir en el motor | Medio | M | B15 | 2 |
| B19 | Dirección de arte única: resolver el choque entre LITH y el mundo, aumentar la escala de los enemigos (×1,5–2) y dar contraste al campo | **Alto** | L | P2 | 2 |
| B20 | Escenarios sin identidad (tinte del 7,5–14 % y 8 adornos) | Medio | M–L | B19 | 2 |
| B21 | Historia solo en ventanas: llevarla al campo, a las reacciones de LITH y a consecuencias en el juego | Medio | M | B11, P1 | 2 |
| B22 | Tipografía solo de Windows: distribuir una fuente web con licencia libre | Medio | S | B19 | 2 |
| B23 | Móvil: textos según la entrada, HUD del 46 %, etiqueta «APUNTAR» y taller con las mejoras por debajo del pliegue | Alto si el móvil es plataforma objetivo | M | P3 | 2 |
| B24 | Optimizar `enemy()` (degradados por fotograma) solo si se apunta a móviles modestos | Bajo | S | P3 | 3 |
| B25 | Duración: unos 4 minutos de combate en campaña | Alto | L | B08–B12, B15 | 3 |
| B26 | Código muerto puntual (rama de contacto del jefe, propiedades sin leer) | Bajo | S | B01 | 0 |

Orden recomendado **(opinión)**: B01 → B02 y B03 → B07 → B13 (mejora visible y barata) → B08, B09, B12 → B11 → B15 → B19. Conviene **no añadir contenido (B25) antes de que el bucle base tenga decisiones**: más capítulos con el diseño actual solo alargan lo trivial.

---

## 5. Preguntas que debes decidir tú

1. **P1 · Género.** ¿NÚCLEO es un arcade de reflejos (puntería, densidad, sensación), un juego de estrategia ligera (configuraciones, decisiones en el taller) o una experiencia narrativa corta? Cada opción reordena el backlog.
2. **P2 · LITH y el arte generado.** ¿Mantener los retratos generados con IA y declararlo, sustituirlos por arte propio o encargado, o rediseñar a LITH en el mismo lenguaje vectorial del juego?
3. **P3 · Plataforma.** ¿Web de escritorio (por ejemplo, itch.io), móvil o un envoltorio para tiendas? Decide si el móvil (B23) es prioritario o secundario.
4. **P4 · Duración y fracaso.** ¿Cuánto debe durar la campaña y con qué frecuencia debería perder un jugador medio en Normal? Hoy: unos 4 minutos y nunca.
5. **P5 · Supervivencia.** ¿Es un modo principal (rejugabilidad, récords) o un extra? ¿Se elimina el muro de la oleada 5 o se convierte en el examen de entrada?
6. **P6 · Nombre.** ¿«NÚCLEO · Última luz», «NÚCLEO · Defensa del reactor» u otro? ¿Se renombra «AURA» en el código?
7. **P7 · Compatibilidad.** ¿Se pueden romper los guardados v4 y v5 al rediseñar la economía? Hoy la validación estricta (`js/storage.js:22-43`) encarece cualquier cambio de estado.
8. **P8 · Idioma.** ¿Solo español o también inglés? Si es inglés, conviene separar los textos ahora.
9. **P9 · Modelo de publicación.** ¿Gratis, de pago o con donaciones? Afecta a las exigencias de licencias y de declaración de IA.
10. **P10 · El protocolo como mecánica.** ¿Quieres que el giro narrativo (máquinas que obedecen un error) cambie las reglas del juego, por ejemplo con reclasificar en lugar de destruir, o que se quede como trasfondo?

---

## Anexo: cómo reproducir

```bash
npm test                                   # pruebas del proyecto (incluye el recorrido de 223 s)
node tools/analisis/simular.cjs 10         # C: 600 partidas → docs/analisis-datos/simulacion.{md,json}
node tools/analisis/numeros.cjs            # B: tablas de balance → docs/analisis-datos/numeros.md (usa simulacion.json)
node tools/analisis/arquitectura.cjs       # G → docs/analisis-datos/arquitectura.md
node tools/analisis/recursos.cjs           # I → docs/analisis-datos/recursos.md
node tools/analisis/capturas.cjs           # F → docs/analisis-capturas/*.png y capturas.json (Edge o Chrome instalados)
node tools/analisis/rendimiento.cjs        # H → docs/analisis-datos/rendimiento.{md,json} (~90 s)
```

Los scripts de navegador usan `NUCLEO_BROWSER_PATH` si existe; si no, el canal `msedge` o `chrome` de Playwright. Abren un servidor local temporal y un perfil temporal, así que no tocan los guardados reales. El cargador común está en `tools/analisis/cargar.cjs`.
