# Simulación de partidas (generado por tools/analisis/simular.cjs)

Semillas por combinación: 10. Paso fijo 1/120 s, como app.js. Tiempo de cálculo: 27 s.
Valores: mediana entre semillas salvo indicación. "Derrotas" = media de derrotas por partida (reintento desde el checkpoint, como el botón Reintentar).

## Precisión medida (disparos manuales que impactan)

| Perfil | Precisión medida | Disparos LITH / total |
| --- | --- | --- |
| Buena (90 %) | 90 % | 7 % |
| Media (60 %) | 60 % | 23 % |
| Mala (35 %) | 36 % | 10 % |
| Mala (35 %) sin LITH | 36 % | 0 % |

## Campaña: resumen por dificultad y perfil

| Dificultad | Perfil | Completada | Combate total (s) | Con reintentos (s) | Derrotas/partida | Vida mínima | Bajas | Elecciones de módulo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Relax | Buena (90 %) | 10/10 | 236 | 236 | 0 | 96 % | 124 | 1/1/1/1/1/1/1/1/1/1 |
| Relax | Media (60 %) | 10/10 | 239 | 239 | 0 | 96 % | 124 | 1/1/1/1/1/1/1/1/1/1 |
| Relax | Mala (35 %) | 10/10 | 250 | 250 | 0 | 93 % | 124 | 1/1/1/1/1/1/1/1/1/1 |
| Relax | Mala (35 %) sin LITH | 10/10 | 257 | 257 | 0 | 96 % | 123 | 1/1/1/1/1/1/1/1/1/1 |
| Normal | Buena (90 %) | 10/10 | 225 | 225 | 0 | 92 % | 128 | 1/1/1/1/1/1/1/1/1/1 |
| Normal | Media (60 %) | 10/10 | 228 | 228 | 0 | 92 % | 126 | 1/1/1/1/1/1/1/1/1/1 |
| Normal | Mala (35 %) | 10/10 | 242 | 242 | 0 | 83 % | 125 | 1/1/1/1/1/1/1/1/1/1 |
| Normal | Mala (35 %) sin LITH | 10/10 | 253 | 253 | 0 | 85 % | 125 | 1/1/1/1/1/1/1/1/1/1 |
| Intenso | Buena (90 %) | 10/10 | 221 | 221 | 0 | 90 % | 131 | 1/1/1/1/1/1/1/1/1/1 |
| Intenso | Media (60 %) | 10/10 | 227 | 227 | 0 | 90 % | 130 | 1/1/1/1/1/1/1/1/1/1 |
| Intenso | Mala (35 %) | 10/10 | 247 | 247 | 0 | 75 % | 128 | 1/1/1/1/1/1/1/1/1/1 |
| Intenso | Mala (35 %) sin LITH | 10/10 | 262 | 262 | 0 | 79 % | 124 | 1/1/1/1/1/1/1/1/1/1 |

## Campaña Relax: por capítulo (duración limpia s · vida mínima · derrotas medias)

| Capítulo | Buena (90 %) | Media (60 %) | Mala (35 %) | Mala (35 %) sin LITH |
| --- | --- | --- | --- | --- |
| 1 | 41 s · 100 % · 0 | 42 s · 100 % · 0 | 46 s · 100 % · 0 | 47 s · 100 % · 0 |
| 2 | 37 s · 100 % · 0 · aux≥100 | 38 s · 100 % · 0 · aux≥100 | 40 s · 100 % · 0 · aux≥97 | 41 s · 100 % · 0 · aux≥97 |
| 3 | 48 s · 100 % · 0 | 50 s · 100 % · 0 | 53 s · 100 % · 0 | 55 s · 100 % · 0 |
| 4 | 37 s · 100 % · 0 | 38 s · 100 % · 0 | 39 s · 100 % · 0 | 40 s · 100 % · 0 |
| 5 | 73 s · 96 % · 0 | 72 s · 96 % · 0 | 72 s · 93 % · 0 | 72 s · 96 % · 0 |

## Campaña Normal: por capítulo (duración limpia s · vida mínima · derrotas medias)

| Capítulo | Buena (90 %) | Media (60 %) | Mala (35 %) | Mala (35 %) sin LITH |
| --- | --- | --- | --- | --- |
| 1 | 36 s · 100 % · 0 | 36 s · 100 % · 0 | 41 s · 100 % · 0 | 45 s · 100 % · 0 |
| 2 | 32 s · 100 % · 0 · aux≥100 | 33 s · 100 % · 0 · aux≥100 | 36 s · 100 % · 0 · aux≥90 | 40 s · 100 % · 0 · aux≥90 |
| 3 | 48 s · 100 % · 0 | 49 s · 100 % · 0 | 56 s · 100 % · 0 | 58 s · 100 % · 0 |
| 4 | 36 s · 100 % · 0 | 36 s · 100 % · 0 | 37 s · 100 % · 0 | 37 s · 100 % · 0 |
| 5 | 72 s · 92 % · 0 | 72 s · 92 % · 0 | 72 s · 83 % · 0 | 72 s · 85 % · 0 |

## Campaña Intenso: por capítulo (duración limpia s · vida mínima · derrotas medias)

| Capítulo | Buena (90 %) | Media (60 %) | Mala (35 %) | Mala (35 %) sin LITH |
| --- | --- | --- | --- | --- |
| 1 | 32 s · 100 % · 0 | 34 s · 100 % · 0 | 39 s · 100 % · 0 | 43 s · 100 % · 0 |
| 2 | 29 s · 100 % · 0 · aux≥100 | 31 s · 100 % · 0 · aux≥100 | 36 s · 100 % · 0 · aux≥74 | 41 s · 100 % · 0 · aux≥80 |
| 3 | 51 s · 100 % · 0 | 53 s · 100 % · 0 | 63 s · 100 % · 0 | 68 s · 100 % · 0 |
| 4 | 36 s · 100 % · 0 | 36 s · 100 % · 0 | 37 s · 99 % · 0 | 37 s · 100 % · 0 |
| 5 | 72 s · 90 % · 0 | 72 s · 90 % · 0 | 72 s · 75 % · 0 | 72 s · 79 % · 0 |

## Tiempo de espera por objetivo y densidad (perfil medio, Normal)

«Espera» = segundos en combate sin enemigos de la composición escrita, con el objetivo aún sin cumplir (solo refuerzos cada 3,5 s, engine.js:762-768).

| Capítulo | Espera (s, mediana) | Duración (s) | % del capítulo | Máx. enemigos vivos a la vez | Jefe vivo (s) |
| --- | --- | --- | --- | --- | --- |
| 1 | 0,3 | 36 | 1 % | 2 | 0 |
| 2 | 0 | 33 | 0 % | 2 | 0 |
| 3 | 16,2 | 49 | 33 % | 2 | 0 |
| 4 | 6,1 | 36 | 17 % | 2 | 2,6 |
| 5 | 38,9 | 72 | 54 % | 6 | 5,7 |

### Mismo cuadro, perfil malo (35 %) en Intenso

| Capítulo | Espera (s) | Duración (s) | Máx. enemigos vivos | Jefe vivo (s) |
| --- | --- | --- | --- | --- |
| 1 | 0,8 | 39 | 4 | 0 |
| 2 | 0 | 36 | 5 | 0 |
| 3 | 26,2 | 63 | 5 | 0 |
| 4 | 3,9 | 37 | 5 | 5,3 |
| 5 | 37,1 | 72 | 7 | 9,3 |

## Supervivencia: oleada en la que pierde cada perfil (mediana, mín–máx; tope 80)

| Perfil | Relax | Normal | Intenso |
| --- | --- | --- | --- |
| Buena (90 %) | 35 (33–37) · 8 min | 30 (27–31) · 6 min | 26 (24–29) · 5 min |
| Media (60 %) | 31 (27–33) · 7 min | 25 (15–27) · 6 min | 5 (5–20) · 1 min |
| Mala (35 %) | 27 (23–31) · 8 min | 5 (5–10) · 1 min | 5 (5–5) · 1 min |
| Mala (35 %) sin LITH | 23 (5–25) · 7 min | 5 (5–5) · 2 min | 5 (5–5) · 1 min |

## Estrategias de taller en Supervivencia Normal (oleada alcanzada, mediana)

| Estrategia | Perfil medio | Perfil bueno |
| --- | --- | --- |
| equilibrada | 25 (15–27) | 30 (27–31) |
| potencia | 5 (5–15) | 10 (10–15) |
| cadencia | 5 (5–5) | 5 (5–5) |
| blindaje | 15 (10–20) | 20 (19–20) |
| amplificador | 5 (5–5) | 10 (5–10) |
| sinBlindaje | 5 (5–10) | 26 (15–30) |

## Estrategias de taller en Campaña Normal, perfil medio

| Estrategia | Completadas | Derrotas/partida | Vida mínima | Combate (s) |
| --- | --- | --- | --- | --- |
| equilibrada | 10/10 | 0 | 92 % | 228 |
| potencia | 10/10 | 0,3 | 58 % | 230 |
| cadencia | 0/10 | 13,1 | 34 % | 175 |
| blindaje | 10/10 | 0 | 79 % | 232 |
| amplificador | 6/10 | 8,1 | 42 % | 231 |
| sinBlindaje | 10/10 | 0 | 72 % | 227 |

## Taller típico (perfil medio, Normal, estrategia equilibrada, semilla 1)

| Cap. | Fase | Créditos | Gastado | Compras | Niveles tras compra (P/C/B/A) |
| --- | --- | --- | --- | --- | --- |
| 1 | 1 | 69 | 34 | damage | 1/0/0/0 |
| 1 | 2 | 117 | 87 | rate, damage | 2/1/0/0 |
| 1 | 3 | 131 | 117 | rate, damage | 3/2/0/0 |
| 2 | 1 | 116 | 116 | rate, armor | 3/3/1/0 |
| 2 | 2 | 131 | 125 | damage, armor | 4/3/2/0 |
| 2 | 3 | 161 | 106 | rate | 4/4/2/0 |
| 3 | 1 | 200 | 161 | damage, armor | 5/4/3/0 |
| 3 | 2 | 214 | 144 | rate | 5/5/3/0 |
| 3 | 3 | 345 | 328 | damage, rate | 6/6/3/0 |
| 4 | 1 | 219 | 172 | damage | 7/6/3/0 |
| 4 | 2 | 276 | 266 | rate | 7/7/3/0 |
| 4 | 3 | 317 | 301 | módulo:chain, damage, armor | 8/7/4/0 |
| 5 | 1 | 250 | 209 | armor, armor | 8/7/6/0 |
| 5 | 2 | 307 | 295 | damage | 9/7/6/0 |
