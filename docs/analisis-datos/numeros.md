# Números de balance (generado por tools/analisis/numeros.cjs)

Fórmulas leídas de js/config.js:251-262 y js/engine.js:191-210, 337-372, 804-823.

## B1. Arma del jugador por nivel

| Nivel | Daño/disparo (Potencia) | Disparos/s (Cadencia) | Precio Potencia | Precio Cadencia | Precio Blindaje | Precio Amplificador | Daño pulso (A=n, P=0) | Recarga pulso |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 14 | 2,33 | 34 | 42 | 38 | 46 | 40 | 18 s |
| 1 | 17,8 | 2,7 | 45 | 58 | 48 | 61 | 50 | 17,3 s |
| 2 | 22,6 | 3,13 | 59 | 78 | 60 | 81 | 62 | 16,5 s |
| 3 | 28,7 | 3,63 | 77 | 106 | 75 | 106 | 76 | 15,8 s |
| 4 | 36,4 | 4,21 | 101 | 144 | 93 | 140 | 95 | 15 s |
| 5 | 46,3 | 4,88 | 132 | 196 | 116 | 185 | 117 | 14,3 s |
| 6 | 58,7 | 5,67 | 172 | 266 | 145 | 244 | 145 | 13,5 s |
| 7 | 74,6 | 6,57 | 226 | 362 | 182 | 322 | 180 | 12,8 s |
| 8 | 94,7 | 7,62 | 295 | 492 | 227 | 424 | 224 | 12 s |
| 9 | 120,3 | 8,84 | 387 | 669 | 284 | 560 | 277 | 11,3 s |
| 10 | 152,8 | 10,26 | 507 | 910 | 354 | 739 | 344 | 10,5 s |
| 11 | 194,1 | 11,9 | 663 | 1237 | 443 | 976 | 426 | 9,8 s |
| 12 | 246,5 | 13,33 | 869 | 1682 | 553 | 1288 | 529 | 9 s |

### DPS teórico (100 % de aciertos) por Potencia (filas) y Cadencia (columnas)

| P \ C | 0 | 2 | 4 | 6 | 8 | 10 | 12 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 33 | 44 | 59 | 79 | 107 | 144 | 187 |
| 1 | 41 | 56 | 75 | 101 | 136 | 182 | 237 |
| 2 | 53 | 71 | 95 | 128 | 172 | 232 | 301 |
| 3 | 67 | 90 | 121 | 162 | 219 | 294 | 382 |
| 4 | 85 | 114 | 153 | 206 | 278 | 374 | 486 |
| 5 | 108 | 145 | 195 | 262 | 353 | 475 | 617 |
| 6 | 137 | 184 | 247 | 333 | 448 | 603 | 783 |
| 7 | 173 | 233 | 314 | 423 | 569 | 765 | 995 |
| 8 | 220 | 296 | 399 | 537 | 722 | 972 | 1263 |
| 9 | 280 | 377 | 507 | 682 | 917 | 1234 | 1604 |
| 10 | 355 | 478 | 643 | 866 | 1165 | 1568 | 2038 |

Cadencia llega a su tope (0,075 s) en el nivel 12 (js/config.js:252, engine.js:303). Potencia y Blindaje solo tienen el tope genérico de nivel 120 (engine.js:302).

## B2. Enemigos en campaña

### Base por capítulo y fase (antes del multiplicador de tipo)

| Cap. | Fase | Vida Relax | Vida Normal | Vida Intenso | Vel. Relax | Vel. Normal | Vel. Intenso | Daño contacto (N) | Intervalo aparición (N) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | 17,6 | 22 | 26,4 | 20,7 | 25,2 | 29,2 | 6,3 | 1,75 s |
| 1 | 2 | 19,2 | 24 | 28,8 | 20,7 | 25,2 | 29,2 | 6,3 | 1,75 s |
| 1 | 3 | 20,8 | 26 | 31,2 | 20,7 | 25,2 | 29,2 | 6,3 | 1,75 s |
| 2 | 1 | 21,6 | 27 | 32,4 | 22,5 | 27,4 | 31,8 | 7,5 | 1,35 s |
| 2 | 2 | 23,2 | 29 | 34,8 | 22,5 | 27,4 | 31,8 | 7,5 | 1,35 s |
| 2 | 3 | 24,8 | 31 | 37,2 | 22,5 | 27,4 | 31,8 | 7,5 | 1,35 s |
| 3 | 1 | 25,6 | 32 | 38,4 | 24,3 | 29,6 | 34,3 | 8,8 | 1,35 s |
| 3 | 2 | 27,2 | 34 | 40,8 | 24,3 | 29,6 | 34,3 | 8,8 | 1,35 s |
| 3 | 3 | 28,8 | 36 | 43,2 | 24,3 | 29,6 | 34,3 | 8,8 | 1,35 s |
| 4 | 1 | 29,6 | 37 | 44,4 | 26,1 | 31,8 | 36,9 | 10 | 1,35 s |
| 4 | 2 | 31,2 | 39 | 46,8 | 26,1 | 31,8 | 36,9 | 10 | 1,35 s |
| 4 | 3 | 32,8 | 41 | 49,2 | 26,1 | 31,8 | 36,9 | 10 | 1,35 s |
| 5 | 1 | 33,6 | 42 | 50,4 | 27,9 | 34 | 39,4 | 11,3 | 1,35 s |
| 5 | 2 | 35,2 | 44 | 52,8 | 27,9 | 34 | 39,4 | 11,3 | 1,35 s |
| 5 | 3 | 36,8 | 46 | 55,2 | 27,9 | 34 | 39,4 | 11,3 | 1,35 s |

### Multiplicadores por tipo (js/config.js:43-140) y valores en Normal, capítulo 1 fase 1 → capítulo 5 fase 3

| Tipo | ×Vida | ×Vel. | ×Daño | Radio | Vida C1F1 → C5F3 | Vel. C1 → C5 (u/s) | Segundos hasta el núcleo C1 → C5 | Recompensa C1 → C5 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| scout | 1 | 1 | 1 | 11 | 22 → 46 | 25,2 → 34 | 9,9 → 7,3 | 6 → 14 |
| fast | 0.7 | 1.42 | 0.75 | 9 | 15 → 32 | 35,8 → 48,3 | 7 → 5,2 | 6 → 15 |
| tank | 3.2 | 0.6 | 1.8 | 18 | 70 → 147 | 15,1 → 20,4 | 16 → 11,9 | 13 → 32 |
| shooter | 1.15 | 0.85 | 0.7 | 13 | 25 → 53 | 21,4 → 28,9 | 11,5 → 8,5 | 8 → 21 |
| splitter | 1.6 | 0.78 | 1.1 | 15 | 35 → 74 | 19,7 → 26,5 | 12,5 → 9,2 | 9 → 22 |
| support | 1.2 | 0.72 | 0.6 | 13 | 26 → 55 | 18,1 → 24,5 | 13,6 → 10,1 | 9 → 22 |
| fragment | 0.28 | 1.35 | 0.32 | 6 | 6 → 13 | 34 → 45,9 | 7,5 → 5,5 | 1 → 4 |

Jefes de campaña: Centinela C4 = vida base × 16 (Relax 525, Normal 656, Intenso 787); Controlador C5 = × 34 (Relax 1251, Normal 1564, Intenso 1877) (engine.js:366-369).

Crecimiento total de la campaña en Normal: vida base ×2,09, velocidad ×1,35, daño ×1,8. Diferencia Relax→Intenso en vida: ×1,5; en velocidad: ×1,41.

### Supervivencia por oleada (Normal)

| Oleada | Vida base | Vel. base | Daño base | Intervalo | Lote | Presupuesto | Jefe (vida) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 22 | 26,4 | 7,1 | 1,2 | 1 | 8,5 | — |
| 3 | 28 | 29,1 | 9,3 | 1,14 | 1 | 13,5 | — |
| 5 | 35 | 31,8 | 11,5 | 1,09 | 2 | 18,5 | 1039 |
| 8 | 55 | 35,8 | 14,8 | 1,01 | 2 | 26 | — |
| 10 | 76 | 38,5 | 17 | 0,96 | 2 | 31 | 2277 |
| 15 | 166 | 45,3 | 22,5 | 0,85 | 3 | 43,5 | 4992 |
| 20 | 365 | 52 | 28 | 0,76 | 3 | 56 | 10945 |
| 25 | 800 | 58,8 | 33,5 | 0,67 | 4 | 68,5 | 23996 |
| 30 | 1754 | 65,5 | 39 | 0,59 | 4 | 81 | 52609 |
| 35 | 3845 | 72,3 | 44,5 | 0,53 | 4 | 93,5 | 115343 |
| 40 | 8429 | 79 | 50 | 0,47 | 4 | 106 | 252884 |

## B3. Tiempo para eliminar (TTK) con los niveles del jugador típico

Niveles tomados del taller típico de la simulación (perfil medio, Normal). TTK = (disparos − 1) × intervalo, con 100 % y con 60 % de aciertos. «Margen» = segundos que tarda el tipo en llegar al núcleo ÷ TTK al 60 %.

| Momento | P/C | Tipo | Vida | Daño/disparo | Disparos | TTK 100 % | TTK 60 % | Margen |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C1F1 | 0/0 | scout | 22 | 14 | 2 | 0,43 s | 1 s | 10 |
| C1F1 | 0/0 | fast | 15 | 14 | 2 | 0,43 s | 1 s | 7 |
| C1F1 | 0/0 | tank | 70 | 14 | 6 | 2,15 s | 3,87 s | 4 |
| C1F1 | 0/0 | shooter | 25 | 14 | 2 | 0,43 s | 1 s | 11 |
| C1F1 | 0/0 | support | 26 | 14 | 2 | 0,43 s | 1 s | 14 |
| C1F3 | 2/1 | scout | 26 | 22,6 | 2 | 0,37 s | 0,86 s | 11 |
| C1F3 | 2/1 | fast | 18 | 22,6 | 1 | 0 s | 0,25 s | 19 |
| C1F3 | 2/1 | tank | 83 | 22,6 | 4 | 1,11 s | 2,1 s | 8 |
| C1F3 | 2/1 | shooter | 30 | 22,6 | 2 | 0,37 s | 0,86 s | 13 |
| C1F3 | 2/1 | support | 31 | 22,6 | 2 | 0,37 s | 0,86 s | 16 |
| C2F2 | 3/3 | scout | 29 | 28,7 | 2 | 0,28 s | 0,64 s | 14 |
| C2F2 | 3/3 | fast | 20 | 28,7 | 1 | 0 s | 0,18 s | 23 |
| C2F2 | 3/3 | tank | 93 | 28,7 | 4 | 0,83 s | 1,56 s | 9 |
| C2F2 | 3/3 | shooter | 33 | 28,7 | 2 | 0,28 s | 0,64 s | 16 |
| C2F2 | 3/3 | support | 35 | 28,7 | 2 | 0,28 s | 0,64 s | 19 |
| C3F2 | 5/4 | scout | 34 | 46,3 | 1 | 0 s | 0,16 s | 35 |
| C3F2 | 5/4 | fast | 24 | 46,3 | 1 | 0 s | 0,16 s | 25 |
| C3F2 | 5/4 | tank | 109 | 46,3 | 3 | 0,47 s | 0,95 s | 14 |
| C3F2 | 5/4 | shooter | 39 | 46,3 | 1 | 0 s | 0,16 s | 41 |
| C3F2 | 5/4 | support | 41 | 46,3 | 1 | 0 s | 0,16 s | 49 |
| C4F2 | 7/6 | scout | 39 | 74,6 | 1 | 0 s | 0,12 s | 44 |
| C4F2 | 7/6 | fast | 27 | 74,6 | 1 | 0 s | 0,12 s | 31 |
| C4F2 | 7/6 | tank | 125 | 74,6 | 2 | 0,18 s | 0,41 s | 31 |
| C4F2 | 7/6 | shooter | 45 | 74,6 | 1 | 0 s | 0,12 s | 52 |
| C4F2 | 7/6 | support | 47 | 74,6 | 1 | 0 s | 0,12 s | 61 |
| C5F2 | 8/7 | scout | 44 | 94,7 | 1 | 0 s | 0,1 s | 48 |
| C5F2 | 8/7 | fast | 31 | 94,7 | 1 | 0 s | 0,1 s | 34 |
| C5F2 | 8/7 | tank | 141 | 94,7 | 2 | 0,15 s | 0,36 s | 33 |
| C5F2 | 8/7 | shooter | 51 | 94,7 | 1 | 0 s | 0,1 s | 56 |
| C5F2 | 8/7 | support | 53 | 94,7 | 1 | 0 s | 0,1 s | 66 |
| C5F3 | 9/7 | scout | 46 | 120,3 | 1 | 0 s | 0,1 s | 48 |
| C5F3 | 9/7 | fast | 32 | 120,3 | 1 | 0 s | 0,1 s | 34 |
| C5F3 | 9/7 | tank | 147 | 120,3 | 2 | 0,15 s | 0,36 s | 33 |
| C5F3 | 9/7 | shooter | 53 | 120,3 | 1 | 0 s | 0,1 s | 56 |
| C5F3 | 9/7 | support | 55 | 120,3 | 1 | 0 s | 0,1 s | 66 |

### Puntos de corte: disparos necesarios para un Explorador según Potencia (Normal)

| Momento | P0 | P1 | P2 | P3 | P4 | P5 | P6 | P7 | P8 | P9 | P10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C1F1 (vida 22) | 2 | 2 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| C2F2 (vida 29) | 3 | 2 | 2 | 2 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| C3F2 (vida 34) | 3 | 2 | 2 | 2 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| C4F2 (vida 39) | 3 | 3 | 2 | 2 | 2 | 1 | 1 | 1 | 1 | 1 | 1 |
| C5F3 (vida 46) | 4 | 3 | 3 | 2 | 2 | 1 | 1 | 1 | 1 | 1 | 1 |

### El pulso contra cada tipo (Normal, sin niveles de Amplificador ni Potencia: 40 de daño)

| Momento | scout | fast | tank | shooter | splitter | support |
| --- | --- | --- | --- | --- | --- | --- |
| C1F1 | muere | muere | 57 % | muere | muere | muere |
| C2F2 | muere | muere | 43 % | muere | 86 % | muere |
| C3F2 | muere | muere | 37 % | muere | 74 % | 98 % |
| C5F3 | 87 % | muere | 27 % | 76 % | 54 % | 72 % |

## B4. Créditos ganados frente a precios (campaña, Normal)

Ingreso escrito = recompensa de la composición (engine.js:351) + bonificación de fase 22 + 5·oleada + 12 si no se recibe daño (engine.js:808). No incluye refuerzos ni fragmentos.

| Cap. | Fase | Enemigos | Por bajas | Bonificación | Total fase | Acumulado |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | 5 | 30 | 27 (+12) | 69 | 69 |
| 1 | 2 | 6 | 38 | 32 (+12) | 82 | 151 |
| 1 | 3 | 7 | 52 | 37 (+12) | 101 | 252 |
| 2 | 1 | 6 | 48 | 42 (+12) | 102 | 354 |
| 2 | 2 | 7 | 72 | 47 (+12) | 131 | 485 |
| 2 | 3 | 8 | 91 | 52 (+12) | 155 | 640 |
| 3 | 1 | 7 | 76 | 57 (+12) | 145 | 785 |
| 3 | 2 | 7 | 101 | 62 (+12) | 175 | 960 |
| 3 | 3 | 8 | 128 | 67 (+12) | 207 | 1167 |
| 4 | 1 | 7 | 106 | 72 (+12) | 190 | 1357 |
| 4 | 2 | 7 | 140 | 77 (+12) | 229 | 1586 |
| 4 | 3 | 6 | 213 | 82 (+12) | 307 | 1893 |
| 5 | 1 | 7 | 135 | 87 (+12) | 234 | 2127 |
| 5 | 2 | 8 | 162 | 92 (+12) | 266 | 2393 |
| 5 | 3 | 6 | 244 | 97 (+12) | 353 | 2746 |

Coste acumulado de llevar una mejora al nivel n: damage: n5=316, n8=846, n10=1528 · rate: n5=428, n8=1252, n10=2413 · armor: n5=314, n8=757, n10=1268 · pulse: n5=434, n8=1185, n10=2169.

En la simulación típica el jugador gasta 2461 ¢ en 14 talleres y llega al capítulo 5 con P/C/B/A = 9/7/6/0. Nunca compra Amplificador.

## B5. Valor por crédito de cada mejora

DPS% = aumento relativo del DPS por cada 100 ¢. Blindaje: puntos de vida máximos por 100 ¢ y aumento relativo de la vida máxima. Amplificador: aumento relativo del daño del pulso por 100 ¢.

| Nivel actual | Potencia: +DPS % /100 ¢ | Cadencia: +DPS % /100 ¢ | Blindaje: +PV /100 ¢ | Blindaje: +vida % /100 ¢ | Amplificador: +daño pulso % /100 ¢ | Reparación: PV por 100 ¢ (C3, Blindaje = nivel) |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 79,4 | 38,1 | 118 | 118,4 | 52,2 | 113 |
| 1 | 60 | 27,6 | 94 | 64,7 | 39,3 | 163 |
| 2 | 45,8 | 20,5 | 75 | 39,5 | 29,6 | 214 |
| 3 | 35,1 | 15,1 | 60 | 25,5 | 22,6 | 264 |
| 4 | 26,7 | 11,1 | 48 | 17,3 | 17,1 | 315 |
| 5 | 20,5 | 8,2 | 39 | 11,9 | 13 | 366 |
| 6 | 15,7 | 6 | 31 | 8,4 | 9,8 | 416 |
| 7 | 11,9 | 4,4 | 25 | 6 | 7,5 | 467 |
| 8 | 9,2 | 3,3 | 20 | 4,3 | 5,7 | 518 |
| 9 | 7 | 2,4 | 16 | 3,1 | 4,3 | 568 |
| 10 | 5,3 | 1,8 | 13 | 2,3 | 3,2 | 619 |

Potencia aporta +27 % de DPS por nivel y Cadencia +16 % (js/config.js:251-252). Potencia es más barata en los niveles 0-10 y su precio crece más despacio (×1,31 frente a ×1,36). Además, sube el daño del pulso ×1,08 y el del satélite (config.js:254, engine.js:632). Potencia domina a Cadencia en todos los niveles; Cadencia solo compensa cuando Potencia ya supera los cortes de un disparo.
